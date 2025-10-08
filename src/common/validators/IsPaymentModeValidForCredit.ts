// src/common/validators/IsPaymentModeValidForCredit.ts
import {
    registerDecorator,
    ValidationOptions,
    ValidationArguments,
} from 'class-validator';
import { PaymentMethod, PaymentMode } from 'src/order/dto/createOrder.dto';

export function IsPaymentModeValidForCredit(validationOptions?: ValidationOptions) {
    return function (object: any, propertyName: string) {
        registerDecorator({
            name: 'isPaymentModeValidForCredit',
            target: object.constructor,
            propertyName: propertyName,
            options: validationOptions,
            validator: {
                validate(value: any, args: ValidationArguments) {
                    const { paymentMethod, paidAmount } = args.object as any;


                    if (paymentMethod !== PaymentMethod.CREDIT) return true;


                    if (paidAmount === 0) return true;


                    return value === PaymentMode.CASH || value === PaymentMode.UPI;
                },
                defaultMessage(args: ValidationArguments) {
                    return `paymentMode is required and must be either 'cash' or 'upi' if paymentMethod is 'credit' and paidAmount > 0.`;
                },
            },
        });
    };
}
