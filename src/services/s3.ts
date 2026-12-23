import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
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

// Deleting a key that doesn't exist succeeds, so this is safe for recipes with no images
export async function deleteRecipeImages(recipeId: string): Promise<void> {
    await Promise.all(['left', 'right'].map((position) => s3Client.send(new DeleteObjectCommand({
        Bucket: imageBucket(),
        Key: `images/${recipeId}/image_${position}.jpeg`
    }))));
}
