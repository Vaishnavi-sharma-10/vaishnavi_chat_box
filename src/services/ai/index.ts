import type { AIServiceInterface, AssistantResponse, WorkspacePlan, WorkspacePlanInput } from '../../types/ai';
import type { Workspace } from '../../types/workspace';
import { generateLocalWorkspacePlan } from './mockPlanner';
import { runLocalAssistant } from './mockAssistant';

/**
 * Simulated prototype AI service implementing AIServiceInterface.
 * Designed so a real backend endpoint (e.g. POST /api/ai/plan) can replace
 * this implementation without modifying UI or store consumers.
 */
class SimulatedAIService implements AIServiceInterface {
  readonly providerLabel = 'Local Prototype Planner (Simulated)';
  readonly isSimulated = true;

  async planWorkspaceFromPrompt(input: WorkspacePlanInput): Promise<WorkspacePlan> {
    await new Promise((resolve) => setTimeout(resolve, 650));
    return generateLocalWorkspacePlan(input);
  }

  async processAssistantRequest(
    prompt: string,
    workspace: Workspace,
    verbosity: 'concise' | 'detailed' = 'concise'
  ): Promise<AssistantResponse> {
    await new Promise((resolve) => setTimeout(resolve, 350));
    return runLocalAssistant(prompt, workspace, verbosity);
  }
}

export const aiService: AIServiceInterface = new SimulatedAIService();
