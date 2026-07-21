import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from './database';
import { User } from './User';

export const VALID_CATEGORIES = ['Food', 'Transport', 'Utilities', 'Entertainment', 'Health', 'Other'] as const;
export type ExpenseCategory = typeof VALID_CATEGORIES[number];

interface ExpenseAttributes {
  id: string;
  user_id: string;
  amount: number;
  date: string;
  description: string;
  category: ExpenseCategory;
  created_at: Date;
  updated_at: Date;
}

interface ExpenseCreationAttributes extends Optional<ExpenseAttributes, 'id' | 'created_at' | 'updated_at'> {}

export class Expense extends Model<ExpenseAttributes, ExpenseCreationAttributes> implements ExpenseAttributes {
  public id!: string;
  public user_id!: string;
  public amount!: number;
  public date!: string;
  public description!: string;
  public category!: ExpenseCategory;
  public created_at!: Date;
  public updated_at!: Date;
}

Expense.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.UUID,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id',
      },
      onDelete: 'CASCADE',
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      validate: {
        min: 0.01,
      },
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
    },
    description: {
      type: DataTypes.STRING(500),
      allowNull: false,
      validate: {
        len: [1, 500],
      },
    },
    category: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        isIn: [VALID_CATEGORIES as unknown as string[]],
      },
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'expenses',
    modelName: 'Expense',
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
  }
);

// Relationships
User.hasMany(Expense, { foreignKey: 'user_id', as: 'expenses' });
Expense.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
