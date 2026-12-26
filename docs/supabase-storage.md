# Set up Supabase image uploads

Images are stored in a public Supabase Storage bucket named `portfolio-images`. Portfolio content and image URLs remain in Postgres. Uploads still pass through the Node API, which checks admin membership, validates the image bytes, resizes to fit 1920 × 1920, removes metadata, and converts to WebP.

## 1. Run the storage migration

In your existing Supabase project, open **SQL Editor → New query**, paste [002_image_storage.sql](../supabase/migrations/002_image_storage.sql), and run it. Then run [003_image_deletion.sql](../supabase/migrations/003_image_deletion.sql) to enable deleting stored images from the website. Both are safe to run again.

This requires [001_portfolio.sql](../supabase/migrations/001_portfolio.sql) to have been run already. Do not rerun migration 001 on an existing project. Migration 002 is safe to run again and preserves existing portfolio data and images.

Migration 002 creates:

- The **public** `portfolio-images` bucket, with a 5 MiB object-size limit and WebP-only storage. The app accepts JPEG, PNG, or WebP input up to 5 MiB / 20 megapixels and converts it before upload.
- An insert policy for signed-in users listed in `public.admins`, limited to `images/` paths ending in `.webp`.
- Restrictive policies preventing anonymous users and viewers from managing objects in this bucket, including when broader policies exist for other buckets.

Public downloads do not need an RLS SELECT policy. Migration 003 adds admin-only SELECT and DELETE policies so the Storage API can delete unused images; a database policy protects images referenced by the saved portfolio. No overwrite access is granted. All uploaded images are public immediately, even before you save the portfolio. [Bucket access model](https://supabase.com/docs/guides/storage/buckets/fundamentals)

## 2. Keep your existing environment variables

The backend uses its existing `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, plus the admin's verified session token. No service-role key, S3 key, Google credential file, or new frontend setting is needed. Storage RLS independently checks admin access on upload. [Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

If you added `GCS_BUCKET_NAME` or `GOOGLE_APPLICATION_CREDENTIALS` to `server/.env` or Render, remove them. Remove the GCP Secret File from Render when it is no longer used by another service. Keep downloaded credentials out of Git; the old ignore rules remain for that reason.

## 3. Install and restart

From the repository root:

```powershell
npm.cmd ci
npm.cmd run dev:server
```

In another terminal:

```powershell
npm.cmd run dev
```

For Render, deploy the updated backend using the existing build/start commands. The updated Blueprint no longer requests GCP settings.

## 4. Try an upload

1. Sign in with your existing admin account and open `/admin`.
2. Choose **Portrait image**, or select **Entry image** in a project, experience, achievement, or hobby.
3. Wait for the preview, then click **Save portfolio**.
4. Refresh the public page, including in a signed-out/incognito window. The image URL should use your Supabase project's `/storage/v1/object/public/portfolio-images/` endpoint.

The **Use an existing image URL instead** option still supports older assets. Clearing or replacing an image does not delete its stored file. Check **Storage → Usage** and the project's current [plan allowances](https://supabase.com/pricing).

## Delete an image from the website

1. Run migration 003 once and restart/redeploy the updated API.
2. In `/admin`, click **Delete image** beside an uploaded Supabase image and confirm. This clears the image from the draft and schedules its stored file for deletion.
3. Click **Save portfolio**. The API validates and saves the portfolio first, then calls Supabase Storage to delete the file. It rejects the save if the image is still used elsewhere in the draft. Conflicting or failed saves do not delete files.

**Clear image** only removes the reference. **Keep stored files** cancels scheduled file deletion while retaining other draft edits. **Reload latest** can discard unsaved removal/deletion requests. Deleting an entire entry does not automatically delete its image: use **Delete image** before removing the entry if you want both removed.

Only URLs generated for this project's `portfolio-images` bucket show the delete action. External images and `/assets/` files cannot be deleted through this feature. If the portfolio saves but Storage deletion fails, the editor reports the remaining files and lets you save again to retry; it does not claim those files were deleted. Files that were already removed outside the website may need **Keep stored files** to dismiss their retry request.

Deletion uses the Storage API, not direct SQL. If object versioning is enabled, older versions may be retained and still use storage; deleting the current object does not revoke copies already downloaded or cached. [Supabase deletion behavior](https://supabase.com/docs/guides/storage/management/delete-objects)

## 5. Retire GCP resources, if you created them

Existing Google image URLs are preserved; files are not automatically copied. Re-upload their original images through the editor and save each change before removing the old bucket. Then delete unused GCP objects/buckets and revoke unused service-account keys in Google Cloud. Removing the SDK or Render credentials does not delete cloud resources or stop storage charges for retained objects.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Setup error mentioning migration 002 | Run `002_image_storage.sql` in the same project used by the API. Confirm the `portfolio-images` bucket exists. |
| Upload returns 401/403 from the API | Sign in again and confirm your UUID is in `public.admins`. Viewers cannot upload. |
| Upload returns 502 | Check bucket policies, Supabase Storage availability, and usage limits. Run migration 002 again if needed; do not disable RLS or add broad upload policies. |
| Preview or public image fails | Confirm the bucket is Public. Use the returned public URL, not a dashboard URL or private/signed URL. |
| File rejected | Use a non-animated JPEG, PNG or WebP up to 5 MiB and 20 megapixels. SVG, GIF, HEIC, corrupt files and mismatched MIME types are rejected. |
| Old Google image stops loading | The old file has not been migrated or its bucket is no longer public. Re-upload the original image and save. |

Tests exercise image processing, admin checks, caller-scoped uploads with the real Supabase SDK and mocked network responses, URL generation, missing-bucket errors and Storage failures. Live bucket permissions and persistence require verification against your configured project.
