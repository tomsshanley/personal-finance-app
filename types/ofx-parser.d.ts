declare module 'ofx-parser' {
    export function parse(data: string): Promise<any>;
}
