import { IsNotEmpty, IsString } from "class-validator";

export class DeleteCategoryDto {



    @IsNotEmpty()
    @IsString()
    reason?: string;
}