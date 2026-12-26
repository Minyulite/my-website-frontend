# Set up Google Cloud image uploads

This portfolio uses **Google Cloud Storage (GCS)**, Google's object storage equivalent to Amazon S3. It uses the native GCS SDK, so you do not need AWS access keys, S3 endpoints, or GCS HMAC keys. Supabase continues to store portfolio data and image URLs; GCS stores the image files.

Uploads go through the Node API on Render. The API checks Supabase admin membership, accepts one JPEG/PNG/WebP up to 5 MiB and 20 megapixels, validates the actual image, auto-orients it, fits it inside 1920 × 1920 pixels, strips metadata, and converts it to WebP. It then creates a uniquely named object. No bucket CORS setup is needed because the browser uploads to your API. Existing image URLs keep working.

## 1. Create a project and enable billing

1. Open [Google Cloud Console](https://console.cloud.google.com/).
2. Use the project selector at the top, choose **New project**, and create a project such as `yanaphat-portfolio`. Select it.
3. Open **Billing** and link a billing account to this project. Cloud Storage usage, operations, and network traffic can incur charges. Create a budget alert under **Billing → Budgets & alerts**; alerts do not cap spending.
4. Under **APIs & Services → Library**, find **Cloud Storage API** (`storage.googleapis.com`) and enable it if it is not already enabled.

## 2. Create a dedicated image bucket

1. Open **Cloud Storage → Buckets → Create**.
2. Choose a globally unique name, for example `yanaphat-portfolio-images-YOUR_UNIQUE_SUFFIX`. Record the exact name; this becomes `GCS_BUCKET_NAME`.
3. Choose a region near your visitors and deployment. For a Thailand audience, Singapore (`asia-southeast1`) is one option. Choose **Standard** storage for frequently viewed portfolio images.
4. Set access control to **Uniform**.
5. For this dedicated public-image bucket, leave **Enforce public access prevention on this bucket** unchecked. If the bucket already exists, its **Permissions** tab has a public access prevention setting. Organization policies may still enforce prevention; see troubleshooting below.
6. Review the data protection settings and create the bucket. Retention locks are unnecessary for portfolio images; soft delete/versioning can retain billable data when you remove files, so review those choices.

The bucket is for public portfolio images only. Do not store private documents or credentials in it.

## 3. Allow visitors to view images

1. Open your new bucket → **Permissions → Grant access**.
2. Enter `allUsers` in **New principals**.
3. Select **Storage Object Viewer** and save, then confirm **Allow public access**.

This grants public read/list access on this bucket, not upload access. The app uses permanent URLs such as `https://storage.googleapis.com/BUCKET/images/2026-12/UUID.webp`. Public access must remain enabled for these URLs to work. [Google's public-access instructions](https://docs.cloud.google.com/storage/docs/access-control/making-data-public)

## 4. Create the backend's service account

1. Open **IAM & Admin → Service Accounts → Create service account**.
2. Name it `portfolio-image-uploader` and create it. Skip the optional project-wide role and user-access steps.
3. Copy its email, such as `portfolio-image-uploader@YOUR_PROJECT_ID.iam.gserviceaccount.com`.
4. Return to the image bucket → **Permissions → Grant access**.
5. Add the service account email with **Storage Object Creator** (`roles/storage.objectCreator`). Grant this on the bucket, not the whole project.

The API only creates new UUID-named files. It needs no overwrite/delete permission or project-wide Storage Admin role. [Cloud Storage roles](https://docs.cloud.google.com/iam/docs/roles-permissions/storage)

## 5. Configure local credentials

1. Open **IAM & Admin → Service Accounts**, select the uploader, and open **Keys**.
2. Choose **Add key → Create new key → JSON → Create**. This downloads the credential file. The contents are a secret; do not paste them into chat or frontend environment variables.
3. In this repository, create a `.secrets` folder and copy the download into it as `gcp-service-account.json`. This folder is ignored by Git. Keep any other copies outside source control too.
4. Add these two lines to **`server/.env`**, keeping your existing Supabase configuration:

   ```dotenv
   GCS_BUCKET_NAME=YOUR_EXACT_BUCKET_NAME
   GOOGLE_APPLICATION_CREDENTIALS=D:/git/my-website-frontend/.secrets/gcp-service-account.json
   ```

   Use your actual absolute path. Forward slashes work on Windows. The credential variable holds the **path**, not the JSON contents.

5. Restart the backend:

   ```powershell
   npm.cmd run dev:server
   ```

The app uses Google Application Default Credentials. An already configured local ADC setup also works without a JSON key path. If an organization blocks key creation, use an approved ADC/Workload Identity Federation setup instead of changing its policy. Render's [managed OIDC authentication](https://render.com/docs/oidc) can be used for a keyless production setup with the same SDK. [Google's key instructions](https://docs.cloud.google.com/iam/docs/keys-create-delete)

## 6. Configure Render

1. Open the **backend Web Service** in Render, then **Environment**.
2. Under **Secret Files**, choose **Add file**. Name it `gcp-service-account.json` and paste the credential JSON into its contents. Save it in Render; do not commit the file.
3. Add these backend environment variables:

   ```dotenv
   GCS_BUCKET_NAME=YOUR_EXACT_BUCKET_NAME
   GOOGLE_APPLICATION_CREDENTIALS=/etc/secrets/gcp-service-account.json
   ```

4. Save and deploy. The existing `render.yaml` includes these environment settings; you still need to add the secret file yourself.

Render exposes uploaded secret files at `/etc/secrets/<filename>`. No GCP environment variables belong in the React app. Rotate/revoke the service-account key in GCP if it is ever exposed. [Render secret files](https://render.com/docs/configure-environment-variables)

## 7. Upload an image

1. Start the React frontend with `npm.cmd run dev` and sign in as an admin.
2. Open `/admin`. Under **Profile**, choose a file in **Portrait image**; each project, experience, achievement, and hobby has an **Entry image** picker too.
3. Wait for the upload and preview. Click **Save portfolio**.
4. Open the public page and refresh. The saved image should remain visible, including in a signed-out/incognito browser.

No Supabase migration is needed. The returned public URL is saved in the existing `imageUrl` field. You can still expand **Use an existing image URL instead** for older assets.

Uploading creates a public GCS object immediately; saving publishes its reference on the portfolio. Replacing or clearing an image, cancelling editing, or failing to save does not delete that object. Remove unused images manually in GCP after checking they are no longer referenced. This avoids breaking old or shared links. Do not add an automatic age-based deletion rule to the image prefix: older images may still be in use.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Uploads are not configured | Set `GCS_BUCKET_NAME` in `server/.env` or Render and restart/redeploy the API. |
| Upload returns 401 / 403 | Sign in again; confirm your UUID is in Supabase `public.admins`. Viewer accounts cannot upload. |
| Upload returns 502 | Verify the credential file path and JSON, exact bucket name, billing/API status, and uploader's bucket-level Storage Object Creator permission. New IAM grants can take time to propagate. |
| Preview/public image returns 403 | Grant bucket `allUsers` read access and check public access prevention. A successful upload alone does not make a private bucket readable. |
| Cannot add `allUsers` | Your organization may enforce public access prevention or domain-restricted sharing. Ask its administrator for an approved public-assets solution. This integration expects public image URLs. |
| Image rejected | Use a non-animated JPEG, PNG, or WebP, at most 5 MiB and 20 megapixels. SVG, GIF, HEIC, and corrupted or mislabeled files are rejected. |
| Upload returns 429 | Wait a minute. Uploads are limited to 10 requests per minute per IP, in addition to the API's overall limit. |

Automated tests cover admin authorization, input limits, image processing, and storage failures with a fake storage boundary. Live GCP permissions and Render secret files must be verified after you configure your project.
