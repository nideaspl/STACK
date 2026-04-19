import os

def load_prompt(prompt_name):
    """Load a prompt from the prompts directory"""
    prompt_file = os.path.join(os.path.dirname(__file__), 'prompts', f"{prompt_name}.txt")
    with open(prompt_file, 'r', encoding='utf-8') as f:
        return f.read()

# Available prompts
PROMPTS = {
    'incremental_skill_composer': load_prompt('incremental_skill_composer'),
    'api_only': load_prompt('api_only'),
    'no_generalization': load_prompt('no_generalization'),
}