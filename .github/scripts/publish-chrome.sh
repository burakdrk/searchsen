#!/usr/bin/env bash
# Uploads a zip to the Chrome Web Store and submits it for review, calling
# Google's Chrome Web Store API v2 directly as a service account.
#
# Usage: publish-chrome.sh <zip> <version>
#
# Environment:
#   CHROME_SERVICE_ACCOUNT_KEY  contents of the service account's JSON key file
#   CHROME_PUBLISHER_ID         publisher ID from the Developer Dashboard
#   CHROME_EXTENSION_ID         ID of the store item
#
# If the store already holds <version> (in review, staged or published) the
# script uploads nothing and exits 0, so re-running it is safe.
#
# API:   https://developer.chrome.com/docs/webstore/using-api
# Token: https://developers.google.com/identity/protocols/oauth2/service-account#httprest

set -euo pipefail

die() {
  echo "::error::$*" >&2
  exit 1
}

zip=${1:?usage: publish-chrome.sh <zip> <version>}
version=${2:?usage: publish-chrome.sh <zip> <version>}
[ -n "${CHROME_SERVICE_ACCOUNT_KEY:-}" ] || die "CHROME_SERVICE_ACCOUNT_KEY is not set."
[ -n "${CHROME_PUBLISHER_ID:-}" ] || die "CHROME_PUBLISHER_ID is not set."
[ -n "${CHROME_EXTENSION_ID:-}" ] || die "CHROME_EXTENSION_ID is not set."
[ -f "$zip" ] || die "Zip not found: $zip"

# Only the local test points these somewhere else.
token_url=${CWS_TOKEN_URL:-https://oauth2.googleapis.com/token}
api_root=${CWS_API_ROOT:-https://chromewebstore.googleapis.com}

item="publishers/$CHROME_PUBLISHER_ID/items/$CHROME_EXTENSION_ID"
poll_seconds=5
poll_limit_seconds=300

base64url() {
  openssl base64 -A | tr '+/' '-_' | tr -d '='
}

# request <label> <curl arguments...>
# Prints the response body. On a failed request or a non-2xx status it prints
# the status and body to stderr and fails.
request() {
  local label=$1
  shift
  local body status
  body=$(mktemp)
  if ! status=$(curl --silent --show-error --output "$body" --write-out '%{http_code}' "$@"); then
    rm -f "$body"
    die "$label: the request could not be sent."
  fi
  if [ "${status:0:1}" != "2" ]; then
    echo "::error::$label failed with HTTP $status." >&2
    cat "$body" >&2
    echo >&2
    rm -f "$body"
    exit 1
  fi
  cat "$body"
  rm -f "$body"
}

# --- Access token: sign a short-lived JWT with the service account's key and
# --- exchange it at Google's token endpoint.

client_email=$(printf '%s' "$CHROME_SERVICE_ACCOUNT_KEY" | jq -er '.client_email' 2> /dev/null) ||
  die "CHROME_SERVICE_ACCOUNT_KEY is not a service account JSON key (no client_email)."
printf '%s' "$CHROME_SERVICE_ACCOUNT_KEY" | jq -e '.private_key' > /dev/null 2>&1 ||
  die "CHROME_SERVICE_ACCOUNT_KEY is not a service account JSON key (no private_key)."

now=$(date +%s)
jwt_header='{"alg":"RS256","typ":"JWT"}'
jwt_claims=$(jq -cn \
  --arg iss "$client_email" \
  --arg scope "https://www.googleapis.com/auth/chromewebstore" \
  --arg aud "https://oauth2.googleapis.com/token" \
  --argjson iat "$now" \
  --argjson exp "$((now + 600))" \
  '{iss: $iss, scope: $scope, aud: $aud, iat: $iat, exp: $exp}')
jwt_unsigned="$(printf '%s' "$jwt_header" | base64url).$(printf '%s' "$jwt_claims" | base64url)"
jwt_signature=$(printf '%s' "$jwt_unsigned" |
  openssl dgst -sha256 -sign <(printf '%s' "$CHROME_SERVICE_ACCOUNT_KEY" | jq -r '.private_key') -binary |
  base64url) || die "Could not sign with the private_key in CHROME_SERVICE_ACCOUNT_KEY."

token_response=$(request "Token request" --request POST "$token_url" \
  --data-urlencode "grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer" \
  --data-urlencode "assertion=$jwt_unsigned.$jwt_signature")
access_token=$(printf '%s' "$token_response" | jq -er '.access_token' 2> /dev/null) ||
  die "Google's token response had no access_token."
echo "::add-mask::$access_token"
auth="Authorization: Bearer $access_token"

# --- Is this version already in the store?

status_response=$(request "fetchStatus" --header "$auth" "$api_root/v2/$item:fetchStatus")
existing_state=$(printf '%s' "$status_response" | jq -r --arg version "$version" '
  [.submittedItemRevisionStatus, .publishedItemRevisionStatus]
  | map(select(. != null and any(.distributionChannels[]?; .crxVersion == $version)) | .state)
  | map(select(. == "PENDING_REVIEW" or . == "STAGED" or . == "PUBLISHED" or . == "PUBLISHED_TO_TESTERS"))
  | first // empty')
if [ -n "$existing_state" ]; then
  echo "::notice::Chrome Web Store already has version $version ($existing_state). Nothing uploaded."
  exit 0
fi

# --- Upload

echo "Uploading $(basename "$zip") to the Chrome Web Store..."
upload_response=$(request "Upload" --request POST --header "$auth" --upload-file "$zip" \
  "$api_root/upload/v2/$item:upload")
upload_state=$(printf '%s' "$upload_response" | jq -r '.uploadState // empty')

waited=0
while [ "$upload_state" = "IN_PROGRESS" ] || [ "$upload_state" = "UPLOAD_IN_PROGRESS" ]; do
  if [ "$waited" -ge "$poll_limit_seconds" ]; then
    die "The upload was still being processed after $poll_limit_seconds seconds."
  fi
  sleep "$poll_seconds"
  waited=$((waited + poll_seconds))
  upload_state=$(request "fetchStatus" --header "$auth" "$api_root/v2/$item:fetchStatus" |
    jq -r '.lastAsyncUploadState // empty')
done

if [ "$upload_state" != "SUCCEEDED" ]; then
  printf '%s\n' "$upload_response" >&2
  die "The upload ended in state '${upload_state:-unknown}'."
fi

uploaded_version=$(printf '%s' "$upload_response" | jq -r '.crxVersion // empty')
if [ -n "$uploaded_version" ] && [ "$uploaded_version" != "$version" ]; then
  die "The store read version $uploaded_version from the zip, expected $version. Not submitted for review."
fi
echo "Upload succeeded."

# --- Publish: submits the uploaded package for review. It goes live when it
# --- passes, with the item's existing visibility settings.

publish_response=$(request "Publish" --request POST --header "$auth" \
  --header "Content-Type: application/json" --data '{}' "$api_root/v2/$item:publish")
publish_state=$(printf '%s' "$publish_response" | jq -r '.state // empty')
printf '%s' "$publish_response" |
  jq -r '.warningInfo.warnings[]? | "::warning::Chrome Web Store: \(.reason): \(.description)"'

if [ "$publish_state" = "REJECTED" ] || [ "$publish_state" = "CANCELLED" ]; then
  die "The Chrome Web Store answered the submission with state $publish_state."
fi
echo "::notice::Chrome Web Store: version $version submitted (${publish_state:-state not reported})."
