import { readPair } from '../../tools/ifc-export/src/xml';
import { exportFrame } from '../../tools/ifc-export/src/export';

export function convert(xml: string): Promise<Blob> {
  return exportFrame(readPair(xml));
}
