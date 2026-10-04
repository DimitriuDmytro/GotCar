export interface FeatureItem {
  key: string;
  label: string;
}

export interface FeatureCategory {
  title: string;
  items: FeatureItem[];
}

export const CAR_FEATURE_CATEGORIES: FeatureCategory[] = [
  {
    title: 'Безпека та допомога водієві',
    items: [
      { key: 'abs', label: 'Антиблокувальна система (ABS)' },
      { key: 'esp', label: 'Система курсової стійкості (ESP)' },
      { key: 'airbags', label: 'Подушки безпеки (Airbags)' },
      { key: 'blind_spot', label: 'Контроль "сліпих" зон' },
      { key: 'lane_assist', label: 'Асистент утримання в смузі (Lane Assist)' },
      { key: 'adaptive_cruise', label: 'Адаптивний круїз-контроль (ACC)' },
      { key: 'camera_360', label: 'Камера кругового огляду 360°' },
      { key: 'rear_camera', label: 'Камера заднього виду' },
      { key: 'parktronic', label: 'Передні та задні парктроніки' },
      { key: 'brake_assist', label: 'Система екстреного гальмування' },
      { key: 'alarm', label: 'Сигналізація та іммобілайзер' },
      { key: 'central_lock', label: 'Центральний замок' },
    ],
  },
  {
    title: 'Комфорт та салон',
    items: [
      { key: 'leather', label: 'Шкіряний салон' },
      { key: 'heated_front_seats', label: 'Підігрів передніх сидінь' },
      { key: 'heated_rear_seats', label: 'Підігрів задніх сидінь' },
      { key: 'ventilated_seats', label: 'Вентиляція передніх сидінь' },
      { key: 'memory_seats', label: 'Памʼять положення сидінь' },
      { key: 'heated_steering', label: 'Підігрів керма' },
      { key: 'panoramic_roof', label: 'Панорамний дах / люк' },
      { key: 'electric_trunk', label: 'Електропривід кришки багажника' },
      { key: 'keyless_go', label: 'Безключовий доступ (Keyless-Go)' },
      { key: 'air_suspension', label: 'Пневмопідвіска' },
      { key: 'multi_zone_climat', label: 'Клімат-контроль (2-4 зони)' },
      { key: 'electric_mirrors', label: 'Електроскладання дзеркал' },
    ],
  },
  {
    title: 'Мультимедіа та електроніка',
    items: [
      { key: 'carplay', label: 'Apple CarPlay' },
      { key: 'android_auto', label: 'Android Auto' },
      { key: 'wireless_charging', label: 'Бездротова зарядка смартфона' },
      { key: 'premium_audio', label: 'Преміальна акустика (Harman/Burmester/Bose)' },
      { key: 'digital_cockpit', label: 'Цифрова панель приладів' },
      { key: 'head_up_display', label: 'Проекція на лобове скло (Head-Up)' },
      { key: 'navigation', label: 'Навігаційна система (GPS)' },
      { key: 'bluetooth', label: 'Bluetooth / Hands-free звʼязок' },
    ],
  },
  {
    title: 'Оптика та оглядовість',
    items: [
      { key: 'matrix_led', label: 'Matrix LED / Лазерні фари' },
      { key: 'led_headlights', label: 'Світлодіодні LED фари' },
      { key: 'adaptive_lights', label: 'Адаптивне освітлення' },
      { key: 'high_beam_assist', label: 'Автоматичне дальнє світло' },
      { key: 'rain_sensor', label: 'Датчик дощу' },
      { key: 'light_sensor', label: 'Датчик світла' },
      { key: 'headlight_washers', label: 'Омивачі фар' },
    ],
  },
];

export function getFeatureLabel(key: string): string {
  for (const cat of CAR_FEATURE_CATEGORIES) {
    const found = cat.items.find((i) => i.key === key);
    if (found) return found.label;
  }
  return key;
}
