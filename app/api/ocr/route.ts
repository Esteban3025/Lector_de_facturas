import OpenAI from "openai";
import { SYSTEM_PROMPT } from "@/lib/prompt.mjs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("file");
  const isPdf = file instanceof File && file.type === "application/pdf";

  if (!(file instanceof File) || !(isPdf || file.type.startsWith("image/"))) {
    return Response.json({ error: "Subí una imagen o un PDF válido." }, { status: 400 });
  }

  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    const dataUrl = `data:${file.type};base64,${base64}`;

    const response = await client.chat.completions.create({
      model: "gpt-6.2-sol",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Analiza esta factura." },
            isPdf
              ? { type: "file" as const, file: { filename: file.name || "factura.pdf", file_data: dataUrl } }
              : { type: "image_url" as const, image_url: { url: dataUrl } },
          ],
        },
      ],
      response_format: { type: "json_object" },
    });

    const content = response.choices[0].message.content ?? "{}";
    return Response.json(JSON.parse(content));
  } catch (error) {
    console.error(error);
    return Response.json(
      { error: "No se pudo procesar la factura. Intentá de nuevo." },
      { status: 500 }
    );
  }
}
