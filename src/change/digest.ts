import { isUtf8 } from 'node:buffer';
import { readBytesIfExists } from './load.js';

/**
 * What a file contributes to a digest. Valid UTF-8 is its text, hashed as it always
 * was. Anything else is its bytes, which a UTF-8 read would turn into U+FFFD and
 * so lose; the array form cannot equal any text.
 */
export type DigestContent = string | ['bytes', string];

/** A file as the digest sees it, or `null` when there is no regular file there. */
export function readDigestContent(file: string): DigestContent | null {
  const bytes = readBytesIfExists(file);
  if (bytes === null) return null;
  return isUtf8(bytes) ? bytes.toString('utf8') : ['bytes', bytes.toString('base64')];
}
