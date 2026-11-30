import { handleChatToWorkspace } from '../../server/chatHandlers.ts';
import type { ApiRequest, ApiResponse } from '../../server/chatHandlers.ts';

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  await handleChatToWorkspace(req, res);
}
