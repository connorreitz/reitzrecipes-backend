import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { imageBucket } from "../utils/config";

// Default credential chain: the Lambda execution role in AWS, your local credentials under `sam local`.
const s3Client = new S3Client({});

export async function putJpeg(key: string, body: Buffer): Promise<void> {
    await s3Client.send(new PutObjectCommand({
        Bucket: imageBucket(),
        Key: key,
        Body: body,
        ContentType: 'image/jpeg'
    }));
}
