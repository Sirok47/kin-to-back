import {
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AdminDishViewModel, DishInputModel, DishViewModel } from './menu.dto';

export type DishCategoryId =
  | 'season'
  | 'soup'
  | 'salad'
  | 'snack'
  | 'hot'
  | 'sushi'
  | 'roll'
  | 'sets'
  | 'desserts'
  | 'drinks'
  | 'toppings'
  | 'extras';

export type MeasureUnit = 'g' | 'ml' | 'pcs';
export type DishChoiceKind = 'meat' | 'sauce' | 'spicy' | 'custom';
export type DishLabel = 'new' | 'spicy' | 'hit';

export enum DishLabelEnum {
  'new' = 'new',
  'spicy' = 'spicy',
  'hit' = 'hit',
}

export enum DishCategoryIdEnum {
  'season' = 'season',
  'soup' = 'soup',
  'salad' = 'salad',
  'snack' = 'snack',
  'hot' = 'hot',
  'sushi' = 'sushi',
  'roll' = 'roll',
  'sets' = 'sets',
  'desserts' = 'desserts',
  'drinks' = 'drinks',
  'toppings' = 'toppings',
  'extras' = 'extras',
}

export enum MeasureUnitEnum {
  'g' = 'g',
  'ml' = 'ml',
  'pcs' = 'pcs',
}
export enum DishChoiceKindEnum {
  'meat' = 'meat',
  'sauce' = 'sauce',
  'spicy' = 'spicy',
  'custom' = 'custom',
}

@Entity({ name: 'Dishes' })
export class DishEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  prestoId: number;

  @Column('varchar', { length: 100 })
  name: string;

  @Column('varchar', { length: 1000 })
  description: string;

  @Column()
  measureValue: number;

  @Column({ type: 'enum', enum: MeasureUnitEnum })
  measureUnit: MeasureUnit;

  @Column()
  price: number;

  @Column('varchar', { length: 500 })
  imagePath: string;

  @Column({ type: 'enum', enum: DishCategoryIdEnum })
  categoryId: DishCategoryId;

  @Column('boolean', { default: false })
  is_new: boolean = false;
  @Column('boolean', { default: false })
  is_spicy: boolean = false;
  @Column('boolean', { default: false })
  is_hit: boolean = false;

  @OneToMany(() => DishChoiceGroupEntity, (group) => group.dish)
  choiceGroups: DishChoiceGroupEntity[];

  @Column('boolean', { default: true })
  isActive: boolean = true;

  static toInput(entity: DishEntity): DishInputModel {
    const labels: DishLabel[] = [];
    if (entity.is_new) labels.push(DishLabelEnum.new);
    if (entity.is_spicy) labels.push(DishLabelEnum.spicy);
    if (entity.is_hit) labels.push(DishLabelEnum.hit);

    return {
      externalId: entity.prestoId,
      name: entity.name,
      description: entity.description,
      price: entity.price,
      measureValue: entity.measureValue,
      measureUnit: entity.measureUnit,
      categoryId: entity.categoryId,
      labels,
      choiceGroups: (entity.choiceGroups ?? []).map((g) => ({
        id: g.id,
        kind: g.kind ?? undefined,
        title: g.title,
        minSelected: g.minSelected,
        maxSelected: g.maxSelected,
        options: (g.options ?? []).map((o) => ({
          id: o.id,
          name: o.name,
          priceDelta: o.priceDelta,
          dishName: o.dishName,
          prestoHierarchicalId: o.prestoHierarchicalId,
        })),
      })),
    } as DishInputModel;
  }

  static applyTo(
    target: DishEntity,
    input: DishInputModel,
    imagePath: string,
  ): DishEntity {
    target.prestoId = input.externalId;
    target.name = input.name;
    target.description = input.description;
    target.price = input.price;
    target.categoryId = input.categoryId;
    target.measureUnit = input.measureUnit;
    target.measureValue = input.measureValue;
    target.is_new = false;
    target.is_spicy = false;
    target.is_hit = false;
    (input.labels ?? []).forEach((label) => {
      (target as any)['is_' + label] = true;
    });
    target.imagePath = imagePath;
    return target;
  }

  static createEntry(input: DishInputModel, link: string): DishEntity {
    return this.applyTo(new DishEntity(), input, link);
  }

  setActiveState(newState: boolean): void {
    this.isActive = newState;
  }

  mapToViewModel(): DishViewModel {
    const dish = {
      id: this.id,
      name: this.name,
      description: this.description,
      categoryId: this.categoryId,
      price: this.price,
      measureUnit: this.measureUnit,
      measureValue: this.measureValue,
      imageUrl: this.imagePath,
      labels: [] as DishLabel[],
      choiceGroups: (this.choiceGroups ?? [])
        .slice()
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((g) => ({
          id: g.id,
          kind: g.kind ?? null,
          title: g.title,
          minSelected: g.minSelected,
          maxSelected: g.maxSelected,
          options: (g.options ?? [])
            .slice()
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
            .map((o) => ({
              id: o.id,
              name: o.name,
              priceDelta: o.priceDelta ?? 0,
            })),
        })),
    } as DishViewModel;

    if (this.is_spicy) dish.labels.push(DishLabelEnum.spicy);
    if (this.is_hit) dish.labels.push(DishLabelEnum.hit);
    if (this.is_new) dish.labels.push(DishLabelEnum.new);

    return dish;
  }

  mapToAdminViewModel(): AdminDishViewModel {
    const dish = {
      id: this.id,
      name: this.name,
      description: this.description,
      categoryId: this.categoryId,
      price: this.price,
      measureUnit: this.measureUnit,
      measureValue: this.measureValue,
      imageUrl: this.imagePath,
      labels: [] as DishLabel[],
      choiceGroups: (this.choiceGroups ?? [])
        .slice()
        .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
        .map((g) => ({
          id: g.id,
          kind: g.kind ?? null,
          title: g.title,
          minSelected: g.minSelected,
          maxSelected: g.maxSelected,
          options: (g.options ?? [])
            .slice()
            .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
            .map((o) => ({
              id: o.id,
              name: o.name,
              priceDelta: o.priceDelta ?? 0,
              dishName: o.dishName ?? null,
              prestoHierarchicalId: o.prestoHierarchicalId ?? null,
            })),
        })),
      prestoHierarchicalId: this.prestoId,
      isActive: this.isActive,
    } as AdminDishViewModel;

    if (this.is_spicy) dish.labels.push(DishLabelEnum.spicy);
    if (this.is_hit) dish.labels.push(DishLabelEnum.hit);
    if (this.is_new) dish.labels.push(DishLabelEnum.new);

    return dish;
  }

  @CreateDateColumn()
  createdAt: Date;
  @UpdateDateColumn()
  updatedAt: Date;
  @DeleteDateColumn()
  deletedAt?: Date | null;
}

@Entity({ name: 'DishChoiceGroups' })
export class DishChoiceGroupEntity {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column({ type: 'uuid' })
  dishId: string;

  @ManyToOne(() => DishEntity, (dish) => dish.choiceGroups, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'dishId' })
  dish: DishEntity;

  @Column('varchar', { nullable: true })
  kind: DishChoiceKind | null;

  @Column('text')
  title: string;

  @Column('int')
  minSelected: number;

  @Column('int')
  maxSelected: number;

  @Column('int')
  position: number;

  @OneToMany(() => DishChoiceOptionEntity, (option) => option.group)
  options: DishChoiceOptionEntity[];
}

@Entity({ name: 'DishChoiceOptions' })
export class DishChoiceOptionEntity {
  @PrimaryGeneratedColumn('identity')
  id: number;

  @Column('int')
  groupId: number;

  @ManyToOne(() => DishChoiceGroupEntity, (group) => group.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'groupId' })
  group: DishChoiceGroupEntity;

  @Column('text')
  name: string;

  @Column('int', { default: 0 })
  priceDelta: number;

  @Column('text', { nullable: true })
  dishName: string | null;

  @Column('int', { nullable: true })
  prestoHierarchicalId: number | null;

  @Column('int')
  position: number;
}
