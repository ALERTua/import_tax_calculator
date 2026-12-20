# https://github.com/casey/just
set dotenv-load
set shell := ["powershell.exe", "-NoLogo", "-Command"]

# The folder of this file with forward slashes. A single-quoted string of just has no escapes, so only the
# double-quoted "\\" is one backslash.
project_dir := replace(justfile_directory(), "\\", "/")
# The container keeps its database in /data, and the folder data next to this file is mounted there.
data_dir := project_dir + "/data"
image := "import_tax_calculator"
container := "import_tax_calculator"
port := env("PORT", "8000")

# Install the dependencies of the service and of the development tools
install:
    uv sync --all-groups

# Upgrade the dependencies, then run the tests before you commit the new uv.lock
upgrade:
    uv sync --all-groups --upgrade

# Start the Django development server on http://127.0.0.1:PORT
serve PORT=port:
    uv run python manage.py runserver 127.0.0.1:{{PORT}}

# Apply the database migrations to the local database
migrate:
    uv run python manage.py migrate

# Create the migrations for the changed models
makemigrations *ARGS:
    uv run python manage.py makemigrations {{ARGS}}

# Fail when a model change has no migration, as CI does
check-migrations:
    uv run python manage.py makemigrations --check --dry-run

# Open the Django shell with the local settings
django-shell:
    uv run python manage.py shell

# Print a new value for SECRET_KEY in .env
secret-key:
    uv run python -c "from django.core.management.utils import get_random_secret_key; print(get_random_secret_key())"

# Run the tests on each core of the machine, for example: just test apps.import_tax_calculator
test *ARGS:
    uv run python manage.py test --parallel auto {{ARGS}}

# Run the tests in one process, for example to read a failure without the output of other processes
test-serial *ARGS:
    uv run python manage.py test {{ARGS}}

# Format the code, fix the lint findings and check the types
lint:
    uv run ruff format; uv run ruff check --fix; uv run ty check

# Run each pre-commit hook on each file
pre:
    uv run pre-commit run --all-files

# Update the revs of the pre-commit hooks
pre-update:
    uv run pre-commit autoupdate

# Build the image with wslc
build:
    wslc build -t {{image}} "{{project_dir}}"

# Run the image with wslc: the settings come from .env, and the folder data is mounted on /data
run PORT=port:
    New-Item -ItemType Directory -Force "{{data_dir}}" | Out-Null; \
    wslc run -d --name {{container}} -p "{{PORT}}:8000" --env-file "{{project_dir}}/.env" \
    -v "{{data_dir}}:/data" {{image}}

# Stop and remove the container. The folder data with the database stays
stop:
    wslc rm -f {{container}}

# Follow the log of the container
logs:
    wslc logs -f {{container}}

# Open a shell in the running container
shell:
    wslc exec -it {{container}} bash

# Show the recipes
help:
    @just --list
