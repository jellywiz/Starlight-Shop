import * as migration_20260915_194057_initial from './20260915_194057_initial';
import * as migration_20260916_102258_media_description_shared from './20260916_102258_media_description_shared';
import * as migration_20260916_113912_translations_on_one_form from './20260916_113912_translations_on_one_form';
import * as migration_20260916_195225_generated_addresses from './20260916_195225_generated_addresses';
import * as migration_20261004_130717_blur_previews from './20261004_130717_blur_previews';
import * as migration_20261119_053647_payload_3_93 from './20261119_053647_payload_3_93';
import * as migration_20261119_063610_login_throttle from './20261119_063610_login_throttle';
import * as migration_20261202_113532_product_details from './20261202_113532_product_details';
import * as migration_20261207_115900_enquiry_taps from './20261207_115900_enquiry_taps';
import * as migration_20261224_215625_sale_prices from './20261224_215625_sale_prices';
import * as migration_20261224_221808_happy_customers from './20261224_221808_happy_customers';
import * as migration_20261224_224646_sections from './20261224_224646_sections';

export const migrations = [
  {
    up: migration_20260915_194057_initial.up,
    down: migration_20260915_194057_initial.down,
    name: '20260915_194057_initial',
  },
  {
    up: migration_20260916_102258_media_description_shared.up,
    down: migration_20260916_102258_media_description_shared.down,
    name: '20260916_102258_media_description_shared',
  },
  {
    up: migration_20260916_113912_translations_on_one_form.up,
    down: migration_20260916_113912_translations_on_one_form.down,
    name: '20260916_113912_translations_on_one_form',
  },
  {
    up: migration_20260916_195225_generated_addresses.up,
    down: migration_20260916_195225_generated_addresses.down,
    name: '20260916_195225_generated_addresses',
  },
  {
    up: migration_20261004_130717_blur_previews.up,
    down: migration_20261004_130717_blur_previews.down,
    name: '20261004_130717_blur_previews',
  },
  {
    up: migration_20261119_053647_payload_3_93.up,
    down: migration_20261119_053647_payload_3_93.down,
    name: '20261119_053647_payload_3_93',
  },
  {
    up: migration_20261119_063610_login_throttle.up,
    down: migration_20261119_063610_login_throttle.down,
    name: '20261119_063610_login_throttle',
  },
  {
    up: migration_20261202_113532_product_details.up,
    down: migration_20261202_113532_product_details.down,
    name: '20261202_113532_product_details',
  },
  {
    up: migration_20261207_115900_enquiry_taps.up,
    down: migration_20261207_115900_enquiry_taps.down,
    name: '20261207_115900_enquiry_taps',
  },
  {
    up: migration_20261224_215625_sale_prices.up,
    down: migration_20261224_215625_sale_prices.down,
    name: '20261224_215625_sale_prices',
  },
  {
    up: migration_20261224_221808_happy_customers.up,
    down: migration_20261224_221808_happy_customers.down,
    name: '20261224_221808_happy_customers',
  },
  {
    up: migration_20261224_224646_sections.up,
    down: migration_20261224_224646_sections.down,
    name: '20261224_224646_sections'
  },
];
