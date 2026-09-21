import {
  IsArray,
  IsBoolean,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class BarcodeDto {
  /** штрихкод */
  @IsString()
  @IsOptional()
  code?: string;

  /** тип штрихкода (EAN-13, EAN-8) */
  @IsString()
  @IsOptional()
  codeType?: string;
}

export class AttributeDto {
  /** характеристика номенклатуры */
  @IsOptional()
  value?: unknown;
}

export class MenuResponseDto {
  /** список номенклатуры */
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => NomenclatureDto)
  items: NomenclatureDto[];

  /** флаг наличия записей на следующих страницах */
  @IsBoolean()
  outcome: boolean;
}

export class AttributesDto {
  /** калорийность */
  calories?: string | null;

  /** калорийность на единицу */
  caloriesPerUnit?: string | null;

  /** углеводы */
  carbohydrate?: string | null;

  /** жиры */
  fat?: string | null;

  /** выходное количество */
  outQuantity?: string | null;

  /** белки */
  protein?: string | null;

  /** содержание спирта */
  spirit?: string | null;

  /** условия хранения */
  storageConditions?: string | null;

  /** объем */
  volume?: string | null;

  /** вес */
  weight?: string | null;
}

export class ModifierDto {
  /** идентификатор номенклатурной позиции */
  id?: number;

  /** название модификатора или группы модификаторов */
  name?: string;

  /** цена модификатора */
  cost?: number;

  /** количество порций модификатора в базовой единице измерения, которое добавлено в товар */
  baseCount?: number;

  /** количество модификатора */
  count?: number;

  /** максимальное количество модификатора, которое можно выбрать */
  maxCount?: number;

  /** минимальное количество модификатора, которое нужно выбрать */
  minCount?: number;
}

export class NomenclatureDto {
  /** артикул наименования */
  article?: string | null;

  /** характеристики номенклатуры */
  attributes?: AttributesDto;

  /** остаток товара на складе точки продаж */
  balance?: string | null;

  /** массив штрихкодов */
  barcodes?: BarcodeDto[];

  /** цена товара из прайса или колонки цен */
  cost: number;

  /** поле «Описание» из карточки номенклатуры */
  description?: string | null;

  /** идентификатор номенклатуры в формате UUID */
  externalId?: string;

  /** идентификатор раздела */
  hierarchicalId: number;

  /** идентификатор родительского раздела */
  hierarchicalParent: number;

  /** идентификатор номенклатуры */
  id: number;

  /** изображение товара */
  images?: string[] | null;

  /** порядковый номер в каталоге */
  indexNumber?: number;

  /** признак, является ли номенклатура комплектом */
  isKit?: boolean;

  /** признак, является ли идентификатор родителем в иерархии */
  isParent?: boolean | null;

  /** список модификаторов */
  modifiers?: ModifierDto[];

  /** название товара */
  name: string;

  /** код товара, указанный в карточке номенклатуры */
  nomNumber?: string;

  /** признак публикации номенклатурной позиции */
  published?: boolean | null;

  /** короткий код */
  short_code?: number | null;

  /** единица измерения */
  unit?: string;
}
