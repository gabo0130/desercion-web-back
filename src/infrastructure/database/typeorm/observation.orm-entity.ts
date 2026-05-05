import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ReferralOrmEntity } from './referral.orm-entity';

@Entity({ name: 'observations' })
export class ObservationOrmEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'referral_id', type: 'uuid' })
  referralId: string;

  @ManyToOne(() => ReferralOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'referral_id' })
  referral: ReferralOrmEntity;

  @Column({ name: 'created_by', type: 'uuid' })
  createdBy: string;

  @Column({ name: 'observation_text', type: 'text' })
  observationText: string;

  @Column({ name: 'observation_date', type: 'timestamptz' })
  observationDate: Date;

  @Column({ name: 'is_annulled', type: 'boolean', default: false })
  isAnnulled: boolean;

  @Column({ name: 'annulled_at', type: 'timestamptz', nullable: true })
  annulledAt: Date | null;

  @Column({ name: 'annulled_by', type: 'uuid', nullable: true })
  annulledBy: string | null;

  @Column({ name: 'annulled_reason', type: 'text', nullable: true })
  annulledReason: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
