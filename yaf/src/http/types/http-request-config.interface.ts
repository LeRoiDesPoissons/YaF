import { HttpRequestOptions } from "./http-request-options.interface";

export interface HttpRequestConfig extends HttpRequestOptions {
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  body?: unknown;
}