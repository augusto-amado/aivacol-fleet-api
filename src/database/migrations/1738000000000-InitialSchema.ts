import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumnOptions,
  TableForeignKey,
  TableIndex
} from 'typeorm'

const metadataColumns: TableColumnOptions[] = [
  {
    name: 'id',
    type: 'uniqueidentifier',
    isPrimary: true,
    isGenerated: true,
    generationStrategy: 'uuid' as const,
    default: 'NEWSEQUENTIALID()'
  },
  {
    name: 'created_at',
    type: 'datetime2',
    precision: 3,
    default: 'SYSUTCDATETIME()'
  },
  {
    name: 'updated_at',
    type: 'datetime2',
    precision: 3,
    default: 'SYSUTCDATETIME()'
  },
  {
    name: 'created_by',
    type: 'uniqueidentifier'
  }
]

export class InitialSchema1738000000000 implements MigrationInterface {
  name = 'InitialSchema1738000000000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'users',
        columns: [
          ...metadataColumns,
          { name: 'nickname', type: 'nvarchar', length: '50' },
          { name: 'name', type: 'nvarchar', length: '150' },
          { name: 'email', type: 'nvarchar', length: '255' },
          { name: 'password', type: 'nvarchar', length: '255' }
        ]
      })
    )
    await queryRunner.createIndices('users', [
      new TableIndex({
        name: 'UQ_users_nickname',
        columnNames: ['nickname'],
        isUnique: true
      }),
      new TableIndex({
        name: 'UQ_users_email',
        columnNames: ['email'],
        isUnique: true
      })
    ])

    await queryRunner.createTable(
      new Table({
        name: 'brands',
        columns: [
          ...metadataColumns,
          { name: 'name', type: 'nvarchar', length: '100' }
        ],
        indices: [
          {
            name: 'UQ_brands_name',
            columnNames: ['name'],
            isUnique: true
          }
        ]
      })
    )

    await queryRunner.createTable(
      new Table({
        name: 'models',
        columns: [
          ...metadataColumns,
          { name: 'name', type: 'nvarchar', length: '100' },
          { name: 'brand_id', type: 'uniqueidentifier' }
        ],
        indices: [
          {
            name: 'UQ_models_brand_name',
            columnNames: ['brand_id', 'name'],
            isUnique: true
          }
        ]
      })
    )
    await queryRunner.createForeignKey(
      'models',
      new TableForeignKey({
        name: 'FK_models_brands',
        columnNames: ['brand_id'],
        referencedTableName: 'brands',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION'
      })
    )

    await queryRunner.createTable(
      new Table({
        name: 'vehicles',
        columns: [
          ...metadataColumns,
          { name: 'license_plate', type: 'varchar', length: '7' },
          { name: 'chassis', type: 'varchar', length: '17' },
          { name: 'renavam', type: 'varchar', length: '11' },
          { name: 'year', type: 'smallint' },
          { name: 'model_id', type: 'uniqueidentifier' }
        ],
        indices: [
          {
            name: 'UQ_vehicles_license_plate',
            columnNames: ['license_plate'],
            isUnique: true
          },
          {
            name: 'UQ_vehicles_chassis',
            columnNames: ['chassis'],
            isUnique: true
          },
          {
            name: 'UQ_vehicles_renavam',
            columnNames: ['renavam'],
            isUnique: true
          },
          {
            name: 'IX_vehicles_model_id',
            columnNames: ['model_id']
          }
        ]
      })
    )
    await queryRunner.createForeignKey(
      'vehicles',
      new TableForeignKey({
        name: 'FK_vehicles_models',
        columnNames: ['model_id'],
        referencedTableName: 'models',
        referencedColumnNames: ['id'],
        onDelete: 'NO ACTION'
      })
    )
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('vehicles', true)
    await queryRunner.dropTable('models', true)
    await queryRunner.dropTable('brands', true)
    await queryRunner.dropTable('users', true)
  }
}
