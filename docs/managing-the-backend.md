# Managing the Backend
- [Adding or editing models](#adding-or-editing-models)
- [Updating orval types](#updating-orval-types)

## Adding or editing models
Modify `/backend/app/models.py` to add new models

Then, use Tortoise to migrate the database

First, create your migrations

```bash
tortoise makemigrations
```

Confirm that the auto generated files look right. Then, run the migrations.

```bash
tortoise migrate
```

## Updating orval types
When backend routes are edited, the typed frontend API request functions and zod schemas should be generated. This improves data validation and makes it easier to correctly perform requests to the backend. These can be generated using `orval`.

```bash
cd frontend
npx orval
```

You can also use the VSCode task `Generate orval types`

## Updating backend dependencies
Use `pip-review` to interactively bump major versions of pip packages

```bash
pip-review --interactive
```