import { defineRailway, github, project, service, volume } from "railway/iac";

/** US East, the same region as the Supabase project. */
const region = "us-east4-eqdc4a";

const data = volume("updater-data", { region, sizeMB: 10_240 });

export default defineRailway(() => {
  const updater = service("PickPilotV0", {
    source: github("Deer-Leeon/PickPilotV0", { branch: "main", checkSuites: false }),
    build: {
      builder: "DOCKERFILE",
      dockerfilePath: "Dockerfile",
      watchPatterns: [
        "Dockerfile",
        ".dockerignore",
        "scripts/**",
        "supabase/**",
        "Website/package.json",
        "Website/package-lock.json",
        "Website/scripts/**",
        "Website/src/data/**/*.ts",
      ],
    },
    replicas: { [region]: 1 },
    deploy: { restartPolicyType: "ALWAYS" },
    networking: { privateNetworkEndpoint: "pickpilotv0" },
    volumeMounts: {
      "/data": { ...data, backupSchedules: ["DAILY"] },
    },
  });

  return project("bountiful-charisma", {
    variables: { managed: false },
    resources: [updater, data],
  });
});
