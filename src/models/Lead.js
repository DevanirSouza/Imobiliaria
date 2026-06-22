const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Lead = sequelize.define('Lead', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  property_id: {
    type: DataTypes.INTEGER,
    allowNull: true
  },
  name: {
    type: DataTypes.STRING,
    allowNull: false
  },
  email: {
    type: DataTypes.STRING,
    allowNull: false,
    validate: {
      isEmail: true
    }
  },
  phone: {
    type: DataTypes.STRING,
    allowNull: false
  },
  message: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  type: {
    type: DataTypes.STRING, // contact | proposal
    allowNull: false,
    defaultValue: 'contact',
    validate: {
      isIn: [['contact', 'proposal']]
    }
  },
  value_proposal: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: true
  },
  status: {
    type: DataTypes.STRING, // new | in_progress | closed
    allowNull: false,
    defaultValue: 'new',
    validate: {
      isIn: [['new', 'in_progress', 'closed']]
    }
  }
}, {
  tableName: 'leads',
  timestamps: true,
  underscored: true
});

module.exports = Lead;
