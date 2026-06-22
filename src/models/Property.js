const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Property = sequelize.define('Property', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true
  },
  title: {
    type: DataTypes.STRING,
    allowNull: false
  },
  slug: {
    type: DataTypes.STRING,
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: true
  },
  intent: {
    type: DataTypes.STRING, // sale | rent
    allowNull: false,
    validate: {
      isIn: [['sale', 'rent']]
    }
  },
  price: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false
  },
  condo_fee: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00
  },
  iptu: {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: 0.00
  },
  area_useful: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  area_total: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  bedrooms: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  bathrooms: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  suites: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  parking_spaces: {
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0
  },
  address_zip: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address_street: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address_number: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address_complement: {
    type: DataTypes.STRING,
    allowNull: true
  },
  address_neighborhood: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address_city: {
    type: DataTypes.STRING,
    allowNull: false
  },
  address_state: {
    type: DataTypes.STRING,
    allowNull: false
  },
  latitude: {
    type: DataTypes.DECIMAL(10, 8),
    allowNull: true
  },
  longitude: {
    type: DataTypes.DECIMAL(11, 8),
    allowNull: true
  },
  type_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  broker_id: {
    type: DataTypes.INTEGER,
    allowNull: false
  },
  images: {
    type: DataTypes.TEXT,
    allowNull: true,
    defaultValue: '[]',
    get() {
      const rawValue = this.getDataValue('images');
      try {
        return rawValue ? JSON.parse(rawValue) : [];
      } catch (e) {
        return [];
      }
    },
    set(value) {
      this.setDataValue('images', JSON.stringify(value || []));
    }
  },
  is_featured: {
    type: DataTypes.BOOLEAN,
    defaultValue: false
  },
  is_active: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  status: {
    type: DataTypes.STRING, // available | reserved | sold
    defaultValue: 'available',
    validate: {
      isIn: [['available', 'reserved', 'sold']]
    }
  },
  meta_title: {
    type: DataTypes.STRING,
    allowNull: true
  },
  meta_description: {
    type: DataTypes.TEXT,
    allowNull: true
  }
}, {
  tableName: 'properties',
  timestamps: true,
  underscored: true
});

module.exports = Property;
