import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity()
export class RewardSettings {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ type: 'float', default: 1 })
    pointValue: number;

    @Column({ type: 'int', default: 50 })
    minRedeemablePoints: number;

    @Column({ type: 'int', default: 6 })
    pointValidityMonths: number;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
