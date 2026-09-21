import { ApiProperty } from '@nestjs/swagger';

export class PrestoDishViewModel {
  @ApiProperty({
    example: '45',
    description:
      'Id блюда в Presto, нужно указать при добавлении нового блюда в меню.',
  })
  id: number;

  @ApiProperty({
    example: 'Восточный набор',
    description: 'Название блюда в Presto',
  })
  name: string;

  @ApiProperty({
    example: '100',
    description: 'Цена в Presto',
  })
  cost: number;
}
