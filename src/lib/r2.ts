import {
  DeleteObjectsCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

// Cloudflare R2 through its S3-compatible API. Objects are private: the app serves them
// through its own download route, so R2_PUBLIC_URL isn't needed.

interface R2Config {
  client: S3Client;
  bucket: string;
}

let config: R2Config | null = null;

function getR2(): R2Config {
  if (config) return config;

  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error("R2 is not configured: set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_BUCKET_NAME");
  }

  config = {
    bucket,
    client: new S3Client({
      region: "auto", // Required by the SDK, not used by R2
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
  return config;
}

export async function putR2Object(key: string, body: Uint8Array, contentType: string) {
  const { client, bucket } = getR2();
  await client.send(
    new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType })
  );
}

export interface R2Object {
  body: ReadableStream;
  size: number | undefined;
}

// Null when the object doesn't exist.
export async function getR2Object(key: string): Promise<R2Object | null> {
  const { client, bucket } = getR2();
  try {
    const response = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    if (!response.Body) return null;
    return { body: response.Body.transformToWebStream(), size: response.ContentLength };
  } catch (error) {
    if (error instanceof NoSuchKey) return null;
    throw error;
  }
}

// R2 rejects DeleteObjects requests with more than 128 keys.
const DELETE_BATCH_SIZE = 100;

// Deletes objects in batches. Missing keys aren't an error.
export async function deleteR2Objects(keys: string[]) {
  if (keys.length === 0) return;
  const { client, bucket } = getR2();

  for (let start = 0; start < keys.length; start += DELETE_BATCH_SIZE) {
    const batch = keys.slice(start, start + DELETE_BATCH_SIZE);
    const response = await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: batch.map((Key) => ({ Key })), Quiet: true },
      })
    );
    if (response.Errors?.length) {
      throw new Error(`Failed to delete ${response.Errors.length} R2 object(s)`);
    }
  }
}

// Deleting files is cleanup after the database change has happened: a failure is logged
// rather than shown, since the item is already gone.
export async function deleteR2ObjectsQuietly(keys: string[]) {
  try {
    await deleteR2Objects(keys);
  } catch (error) {
    console.error("R2 delete failed:", error);
  }
}
