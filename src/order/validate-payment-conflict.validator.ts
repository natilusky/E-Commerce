import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
} from 'class-validator';
import { GenerateBillDto } from './dto/generate-bill.dto';

@ValidatorConstraint({ name: 'PaymentConflict', async: false })
export class PaymentConflictValidator implements ValidatorConstraintInterface {
    validate(_: any, args: ValidationArguments): boolean {
        const dto: GenerateBillDto = args.object as GenerateBillDto;

        if (dto.items && dto.items.length > 0 && dto.paidAmount != null) {
            return false;
        }

        if ((!dto.items || dto.items.length === 0) && dto.paidAmount == null) {
            return false;
        }

        if (dto.items && dto.items.some((i) => i.price < 0)) {
            return false;
        }

        return true;
    }

    defaultMessage(args: ValidationArguments): string {
        const dto: GenerateBillDto = args.object as GenerateBillDto;

        if (dto.items && dto.items.length > 0 && dto.paidAmount != null) {
            return 'Cannot use both items and paidAmount together.';
        }

        if ((!dto.items || dto.items.length === 0) && dto.paidAmount == null) {
            return 'Either paidAmount or items must be provided.';
        }

        if (dto.items && dto.items.some((i) => i.price < 0)) {
            return 'Item price must not be less than 0.';
        }

        return 'Invalid bill data.';
    }
}
