This will be a greefield project initialization for a flas backend react+vite+typescript frontend web application that will be used to prototype various technologies.  Each demonstration will be served on its own route with dedicated backend modules.  In this phase we just scaffold the application with a test hello-world route serving content delivered by a simple backend.

This project will be served locally for development purposes only so keep all decisions simple and minimal.

One requirement is a root startup.sh script that will need to initialize all environment setup invluding uv dependency installation and venv creation and startup, then backend and frontend server setup, with graceful shutdown.  This script needs to be idempotent.

This generation will be run in FULL AUTO mode and user will be monitoring and will run the startup script during the transition to acceptance test mode, carry on as if the codex agent will have a running environment after this transition.