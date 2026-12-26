// Area: SHARED (CI). Finds the Java program for ci-run.mjs and jenkins.mjs, so both start it by its
// full path instead of leaving the lookup to the operating system.

import { accessSync, constants, statSync } from "node:fs";
import { delimiter, isAbsolute, join } from "node:path";

const JAVA = process.platform === "win32" ? "java.exe" : "java";

function isProgram(file) {
  try {
    accessSync(file, constants.X_OK);
    return statSync(file).isFile();
  } catch {
    return false;
  }
}

/** Full path of Java: JAVA_HOME when set, otherwise the first match in an absolute PATH folder. */
export function javaPath() {
  const home = process.env.JAVA_HOME;
  if (home) {
    const java = join(home, "bin", JAVA);
    if (!isAbsolute(home) || !isProgram(java)) throw new Error(`JAVA_HOME is set, but ${java} is not a usable full path.`);
    return java;
  }
  // Relative PATH entries are skipped: they would depend on the folder the script runs in.
  const java = (process.env.PATH ?? "")
    .split(delimiter)
    .filter((folder) => isAbsolute(folder))
    .map((folder) => join(folder, JAVA))
    .find(isProgram);
  if (!java) throw new Error("Java not found – install Java 21 and set JAVA_HOME or add it to PATH.");
  return java;
}
