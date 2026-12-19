# PRISME WAN 2.2 — espace ZeroGPU gratuit, modèle Apache-2.0.
# Entrée /generate appelée par PRISME : prompt, image optionnelle, format.
import spaces
import gradio as gr
import torch
from diffusers import WanPipeline
from diffusers.utils import export_to_video

MODELE = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
pipe = WanPipeline.from_pretrained(MODELE, torch_dtype=torch.bfloat16)

@spaces.GPU(duration=120)
def generate(prompt, image=None, aspect="9:16"):
    pipe.to("cuda")
    largeur, hauteur = (480, 832) if aspect == "9:16" else (832, 480)
    sortie = pipe(
        prompt=prompt,
        image=image,
        negative_prompt="flou, déformé, texte, logo, filigrane, basse qualité",
        height=hauteur, width=largeur,
        num_frames=49, num_inference_steps=20, guidance_scale=5.0,
    ).frames[0]
    chemin = "/tmp/prisme-wan.mp4"
    export_to_video(sortie, chemin, fps=24)
    return chemin

demo = gr.Interface(
    fn=generate,
    inputs=[
        gr.Textbox(label="Décris ta vidéo"),
        gr.Image(type="pil", label="Image de départ (option)"),
        gr.Radio(["9:16", "16:9"], value="9:16", label="Format"),
    ],
    outputs=gr.Video(label="Ta vidéo WAN 2.2"),
    title="PRISME WAN 2.2",
    description="Wan2.2-TI2V-5B, licence Apache-2.0, ZeroGPU gratuit.",
    api_name="generate",
)
demo.launch()
