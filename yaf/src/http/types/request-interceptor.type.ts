import { HttpRequestConfig } from "./http-request-config.interface";

export type RequestInterceptor = (
  config: HttpRequestConfig
) => HttpRequestConfig | Promise<HttpRequestConfig>;