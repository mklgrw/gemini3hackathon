import google.generativeai as genai
import os
import asyncio
from typing import Optional


class GeminiClient:
    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            raise ValueError("GEMINI_API_KEY not set")

        genai.configure(api_key=api_key)
        self.model_name = 'gemini-2.5-flash-lite'

    async def generate_response(
        self,
        system_instruction: str,
        user_prompt: str,
        response_schema: Optional[dict] = None
    ) -> str:
        """
        Generate response with system instruction.
        If response_schema provided, uses JSON mode.
        """

        # Create model with system instruction
        model = genai.GenerativeModel(
            self.model_name,
            system_instruction=system_instruction
        )

        config = {}
        if response_schema:
            config["response_mime_type"] = "application/json"
            config["response_schema"] = response_schema

        # Wrap synchronous API call in thread to avoid blocking event loop
        response = await asyncio.to_thread(
            model.generate_content,
            user_prompt,
            generation_config=config
        )

        return response.text
