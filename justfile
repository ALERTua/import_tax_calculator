# https://github.com/casey/just
set dotenv-load
set shell := ["powershell.exe", "-NoLogo", "-Command"]

port := env("PORT", "8000")

# Install the development tools
install:
    uv sync --all-groups

# Upgrade the development tools, then commit the new uv.lock
upgrade:
    uv sync --all-groups --upgrade

# Serve the folder site on http://127.0.0.1:PORT, as GitHub Pages serves it
serve PORT=port:
    uv run python -m http.server {{PORT}} --bind 127.0.0.1 --directory site

# Run the tests of the formula against the golden table, for example: just test --test-name-pattern=limit
test *ARGS:
    node --test {{ARGS}}

# Run each pre-commit hook on each file
pre:
    uv run pre-commit run --all-files

# Update the revs of the pre-commit hooks
pre-update:
    uv run pre-commit autoupdate

# Show the recipes
help:
    @just --list
