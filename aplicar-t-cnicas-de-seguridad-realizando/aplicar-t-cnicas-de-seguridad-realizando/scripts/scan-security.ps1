$ErrorActionPreference = "Stop"
docker run --rm -v "${PWD}:/src" semgrep/semgrep semgrep --config /src/semgrep/semgrep.yml /src

