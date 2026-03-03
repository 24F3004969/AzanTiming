export enum Method {
    Standard_Method = "Standard Method",
    Hanafi_Method = "Hanafi Method"
}

export function getMethodName(method: Method): string {
    return method;
}