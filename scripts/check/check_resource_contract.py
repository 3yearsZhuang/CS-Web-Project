"""Guard the multipart and binary contracts expected by the resource UI and BFF."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = "/api/v1/tools/resources"


def check(document: dict) -> None:
    paths = document["paths"]
    upload = paths[BASE + "/upload"]["post"]
    multipart = upload["requestBody"]["content"]["multipart/form-data"]["schema"]
    if "$ref" in multipart:
        multipart = document["components"]["schemas"][multipart["$ref"].split("/")[-1]]
    fields = multipart["properties"]
    if set(multipart.get("required", [])) != {"file"}:
        raise ValueError("Existing file-only clients must remain supported")
    if fields["file"].get("contentMediaType") != "application/octet-stream" and fields[
        "file"
    ].get("format") != "binary":
        raise ValueError("Multipart file must be binary")
    for name in ("title", "description", "resource_type", "tech_tags"):
        variants = fields[name].get("anyOf", [fields[name]])
        expected = "array" if name == "tech_tags" else "string"
        if not any(
            field.get("type") == expected
            and (expected != "array" or field["items"].get("type") == "string")
            for field in variants
        ):
            raise ValueError("Incompatible multipart field: " + name)
    if "201" not in upload["responses"]:
        raise ValueError("The upload BFF expects HTTP 201")
    responses = paths[BASE + "/{resource_id}/file"]["get"]["responses"]
    binary = responses["200"]["content"]["application/octet-stream"]["schema"]
    if binary.get("format") != "binary" or not {"403", "404"} <= responses.keys():
        raise ValueError("Expected a binary attachment with denied and missing cases")
    routes = ROOT / "CS-Web-Frontend/src/app/api/tools/resource"
    for endpoint in ("upload", "[id]/file"):
        if not (routes / endpoint / "route.ts").is_file():
            raise ValueError("Missing resource BFF route: " + endpoint)


if __name__ == "__main__":
    check(json.loads((ROOT / "openapi.baseline.json").read_text(encoding="utf-8")))
    print("Resource contract OK")
