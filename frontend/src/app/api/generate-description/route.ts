import { NextRequest, NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  try {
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

    const body = await request.json().catch(() => ({}));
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

    const userPrompt = `
Склади привабливий, структурований та професійний опис автомобіля українською мовою для публікації на преміальній автомобільній платформі GotCar.

Дані про автомобіль:
- Марка та модель: ${brand} ${model}
- Рік випуску: ${year}
- Пробіг: ${mileage} тис. км
- Двигун: ${engineVolume} (${fuelType})
- Коробка передач: ${gearbox}
- Стан: ${condition || 'Відмінний'}
- Комплектація / опції: ${Array.isArray(features) ? features.join(', ') : features}
- Додаткові особливості: ${extraDetails || 'Офіційне обслуговування, перевірений стан'}

Вимоги до тексту:
1. Захоплюючий вступ із підкресленням статусу та надійності моделі.
2. Короткий список ключових переваг (булети).
3. Технічний стан та юридична чистота (перевірка VIN, готовність до будь-яких діагностик).
4. Заклик до дії (запис на перегляд та тест-драйв через платформу GotCar).
Текст має бути лаконічним, діловим, без надмірної води.
`.trim();

    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1024,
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
    const generatedText =
      anthropicData?.content?.[0]?.text || 'Не вдалося сформувати опис.';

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
