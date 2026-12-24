# The updater. Node 26.12.0 matches the Mac that ran it. The site itself stays on Vercel.
FROM node:26.12.0-bookworm-slim

WORKDIR /app
COPY Website/package.json Website/package-lock.json ./Website/
RUN cd Website && npm ci --omit=dev

COPY Website ./Website
COPY scripts ./scripts
COPY supabase ./supabase

ENV PICKPILOT_DATA=/data
CMD ["node", "--experimental-strip-types", "--import", "./Website/scripts/node-ts.mjs", "scripts/keep-current.mts"]
