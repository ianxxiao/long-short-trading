declare module "moomoo-api" {
  export default class mmWebsocket {
    onlogin: ((ok: boolean, msg: string) => void) | null;
    start(ip: string, port: number, ssl: boolean, key: string): void;
    stop(): void;
    GetSecuritySnapshot(req: unknown): Promise<unknown>;
  }
}
