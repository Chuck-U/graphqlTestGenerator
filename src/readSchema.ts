import fs from "fs";
import axios from "axios";

const readSchema = async (path: string): Promise<unknown> => {
 try {
    const content =  fs.readFileSync(path, "utf-8");
  if (!content) {
    throw new Error("Schema file not found");
  }

  return JSON.parse(content);
 } catch (error) {
    console.error(error);
    throw new Error("Failed to read schema file");

}
};

export default readSchema;