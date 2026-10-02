'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { HelpCircle, ChevronDown, ArrowRight } from 'lucide-react';

interface FaqItem {
  question: string;
  answer: string;
}

const faqs: FaqItem[] = [
  {
    question: 'Як розмістити автомобіль на GodCar?',
    answer:
      'Звʼяжіться з нами зручним способом: через телефон, будь-який месенджер (Telegram, WhatsApp, Viber) або заповніть форму заявки на сторінці «Продати авто». Наш менеджер збере всю необхідну інформацію, допоможе організувати огляд і фотографування та створить перевірене оголошення.',
  },
  {
    question: 'Чи можу я сам створити оголошення?',
    answer:
      'Ні. Для забезпечення максимальної якості, перевірки історії та захисту покупців від шахрайства, усі оголошення створюються, перевіряються та публікуються виключно адміністрацією GodCar.',
  },
  {
    question: 'Як звʼязатися з продавцем або менеджером авто?',
    answer:
      'На сторінці кожного автомобіля розміщено контактний блок із прямими кнопками для дзвінка, переходу в Telegram, WhatsApp, Viber або початку діалогу у внутрішньому онлайн-чаті GodCar.',
  },
  {
    question: 'Як перевірити VIN-код автомобіля?',
    answer:
      'Відкрийте сторінку обраного автомобіля та у блоці «Перевірка VIN-коду» натисніть кнопку «Перевірити VIN». Система автоматично перевірить структуру коду та зробить запит до провайдера історії, якщо сервіс доступний.',
  },
  {
    question: 'Скільки автомобілів можна порівнювати одночасно?',
    answer:
      'Система дозволяє одночасно додавати до порівняльної таблиці до 3 автомобілів. Ви зможете співставити ціни, пробіг, обʼєми двигунів, коробки передач, привід та комплектації.',
  },
  {
    question: 'Що таке розумні сповіщення (Price Drop Alert та Smart Match)?',
    answer:
      'Якщо ціна на додане в обране авто знижується, система автоматично надсилає вам повідомлення «Ціна автомобіля знизилась 💰». Також при збереженні критеріїв пошуку ви отримуватимете сповіщення, як тільки нове авто відповідатиме вашому запиту.',
  },
];

export default function FaqPage() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-[#246BFD] text-xs font-bold">
          <HelpCircle className="w-3.5 h-3.5" />
          <span>База знань</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-[#080D18]">
          Часті запитання (FAQ)
        </h1>
        <p className="text-sm text-slate-500 max-w-lg mx-auto">
          Відповіді на найпопулярніші запитання про роботу платформи, продаж та купівлю перевірених автомобілів.
        </p>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-premium p-6 sm:p-8 divide-y divide-slate-100">
        {faqs.map((faq, idx) => {
          const isOpen = openIdx === idx;
          return (
            <div key={idx} className="py-4 first:pt-0 last:pb-0">
              <button
                onClick={() => setOpenIdx(isOpen ? null : idx)}
                className="w-full text-left flex items-center justify-between gap-4 py-2 font-bold text-base text-[#080D18] hover:text-[#246BFD] transition-colors"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#246BFD]' : ''
                  }`}
                />
              </button>
              {isOpen && (
                <div className="pt-2 text-sm text-slate-600 leading-relaxed font-normal animate-in fade-in duration-150">
                  {faq.answer}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="bg-[#080D18] text-white rounded-3xl p-8 text-center space-y-3 shadow-xl">
        <h3 className="text-xl font-bold">Залишились запитання?</h3>
        <p className="text-xs text-[#8491A5] max-w-md mx-auto">
          Наші експерти з радістю проконсультують вас особисто в чаті або телефоном.
        </p>
        <div className="pt-2">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#246BFD] hover:bg-[#1D58D8] text-white text-xs font-bold rounded-xl shadow-md"
          >
            <span>Звʼязатися з нами</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}
