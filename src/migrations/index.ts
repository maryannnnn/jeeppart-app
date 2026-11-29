import * as migration_20261120_105341_vehicle_taxonomy from './20261120_105341_vehicle_taxonomy';
import * as migration_20261124_191324_catalog_foundation from './20261124_191324_catalog_foundation';
import * as migration_20261124_201118_drop_product_comments from './20261124_201118_drop_product_comments';

export const migrations = [
  {
    up: migration_20261120_105341_vehicle_taxonomy.up,
    down: migration_20261120_105341_vehicle_taxonomy.down,
    name: '20261120_105341_vehicle_taxonomy',
  },
  {
    up: migration_20261124_191324_catalog_foundation.up,
    down: migration_20261124_191324_catalog_foundation.down,
    name: '20261124_191324_catalog_foundation',
  },
  {
    up: migration_20261124_201118_drop_product_comments.up,
    down: migration_20261124_201118_drop_product_comments.down,
    name: '20261124_201118_drop_product_comments'
  },
];
