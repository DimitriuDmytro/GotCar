import { NextRequest, NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const denied = await requireAdmin(req);
    if (denied) return denied;

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        {
          success: false,
          error: 'ANTHROPIC_API_KEY is not configured on the server.',
        },
        { status: 500 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const {
      brand = '',
      model = '',
      year = '',
      mileage = '',
      fuelType = '',
      gearbox = '',
      engineVolume = '',
      condition = '',
      features = [],
      extraDetails = '',
    } = body;

    const facts = [
      `Марка та модель: ${brand} ${model}`,
      year && `Рік випуску: ${year}`,
      mileage && `Пробіг: ${mileage} км`,
      engineVolume && `Двигун: ${engineVolume} ${fuelType}`,
      gearbox && `Коробка передач: ${gearbox}`,
      condition && `Стан (зі слів продавця): ${condition}`,
      features?.length && `Комплектація: ${Array.isArray(features) ? features.join(', ') : features}`,
      extraDetails && `Додатково: ${extraDetails}`,
    ].filter(Boolean);

    const userPrompt = `
Напиши опис автомобіля українською для оголошення на GotCar.

Дані:
${facts.map((f) => `- ${f}`).join('\n')}

Використовуй лише наведені дані. Якщо чогось немає у списку (історія обслуговування, стан, перевірки, кількість власників), не згадуй про це.
Обсяг: 80–150 слів. Спершу одне речення про те, кому підійде це авто, потім 3–5 пунктів списком із головним про авто, наприкінці запрошення зателефонувати або написати менеджеру.
Пиши просто, без вигуків і рекламних кліше. Поверни лише текст опису.
`.trim();

    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        output_config: { effort: 'low' },
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    if (!anthropicResponse.ok) {
      const errText = await anthropicResponse.text();
      return NextResponse.json(
        {
          success: false,
          error: 'Помилка при запиті до моделі штучного інтелекту.',
          details: errText.slice(0, 200),
        },
        { status: 502 }
      );
    }

    const anthropicData = await anthropicResponse.json();
    const generatedText = (anthropicData?.content || [])
      .filter((block: any) => block.type === 'text')
      .map((block: any) => block.text)
      .join('')
      .trim();

    if (!generatedText || anthropicData.stop_reason === 'refusal') {
      return NextResponse.json({ success: false, error: 'Не вдалося сформувати опис.' }, { status: 502 });
    }

    return NextResponse.json({
      success: true,
      description: generatedText,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        success: false,
        error: 'Внутрішня помилка сервера при генерації опису.',
      },
      { status: 500 }
    );
  }
}
