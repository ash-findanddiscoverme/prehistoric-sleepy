/**
 * Remotion entry point.
 *
 * Registers video compositions for Remotion Studio and the render pipeline.
 * Run `npm run remotion:studio` to preview in the browser.
 */

import { registerRoot } from "remotion";
import { Root } from "./root";

registerRoot(Root);
