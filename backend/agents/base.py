from abc import ABC, abstractmethod
from services.gemini import GeminiClient


class BaseAgent(ABC):
    def __init__(self, gemini_client: GeminiClient):
        self.client = gemini_client

    @abstractmethod
    def get_system_instruction(self) -> str:
        """Return system instruction for this role"""
        pass

    async def respond(self, context: str, user_input: str) -> str:
        """Generate response based on role"""
        system = self.get_system_instruction()
        prompt = f"CONTEXT:\n{context}\n\nUSER INPUT:\n{user_input}"
        return await self.client.generate_response(system, prompt)
