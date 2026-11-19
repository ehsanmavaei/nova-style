import "dotenv/config";

import { ensureBucket, validateStorageEnv } from "../src/lib/storage";

async function main(): Promise<void> {
  validateStorageEnv();
  await ensureBucket();
  console.log("ensure-s3-bucket: ok");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
