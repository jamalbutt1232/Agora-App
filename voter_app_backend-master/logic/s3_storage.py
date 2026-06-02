"""S3 uploads — credentials from environment only."""
import boto3

from logic.app_config import (
    aws_access_key_id,
    aws_secret_access_key,
    s3_bucket_name,
    s3_public_base_url,
)


def get_s3_client():
    key = aws_access_key_id()
    secret = aws_secret_access_key()
    if not key or not secret:
        return None
    return boto3.client(
        "s3",
        aws_access_key_id=key,
        aws_secret_access_key=secret,
    )


def upload_file_to_s3(file, bucket_name=None, filename=None, acl="public-read"):
    bucket = bucket_name or s3_bucket_name()
    client = get_s3_client()
    if client is None:
        return RuntimeError("S3 credentials not configured (set AWS_* in .env)")
    try:
        client.upload_fileobj(
            file,
            bucket,
            filename,
            ExtraArgs={"ACL": acl},
        )
    except Exception as e:
        return e
    return None


def public_object_url(object_key: str) -> str:
    try:
        from logic.r2_uploads import public_url_for_key, r2_configured

        if r2_configured():
            return public_url_for_key(object_key)
    except Exception:
        pass
    return f"{s3_public_base_url()}/{object_key}"
