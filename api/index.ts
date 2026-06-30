import { startServer } from "../server.ts";

let appPromise: Promise<any> | null = null;

export default async function handler(req: any, res: any) {
  if (!appPromise) {
    // startServer(false) creates the Express instance but doesn't call app.listen
    appPromise = startServer(false);
  }
  const app = await appPromise;
  return app(req, res);
}
