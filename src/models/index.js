const User = require('./User');
const Type = require('./Type');
const Feature = require('./Feature');
const Property = require('./Property');
const Lead = require('./Lead');
const Schedule = require('./Schedule');
const Review = require('./Review');

// Configuração de Relacionamentos (Associações)

// Imóvel -> Tipo
Property.belongsTo(Type, { foreignKey: 'type_id', as: 'type' });
Type.hasMany(Property, { foreignKey: 'type_id', as: 'properties' });

// Imóvel -> Corretor (User)
Property.belongsTo(User, { foreignKey: 'broker_id', as: 'broker' });
User.hasMany(Property, { foreignKey: 'broker_id', as: 'properties' });

// Imóvel <-> Facilidades (Feature) [Tabela Pivot M-N]
Property.belongsToMany(Feature, {
  through: 'property_features',
  foreignKey: 'property_id',
  otherKey: 'feature_id',
  as: 'features'
});
Feature.belongsToMany(Property, {
  through: 'property_features',
  foreignKey: 'feature_id',
  otherKey: 'property_id',
  as: 'properties'
});

// Lead -> Imóvel
Lead.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
Property.hasMany(Lead, { foreignKey: 'property_id', as: 'leads' });

// Agendamento -> Imóvel
Schedule.belongsTo(Property, { foreignKey: 'property_id', as: 'property' });
Property.hasMany(Schedule, { foreignKey: 'property_id', as: 'schedules' });

// Agendamento -> Cliente (User) [opcional]
Schedule.belongsTo(User, { foreignKey: 'user_id', as: 'user' });
User.hasMany(Schedule, { foreignKey: 'user_id', as: 'schedules' });

// Avaliação -> Corretor (User)
Review.belongsTo(User, { foreignKey: 'broker_id', as: 'broker' });
User.hasMany(Review, { foreignKey: 'broker_id', as: 'reviews' });

// Avaliação -> Cliente (User)
Review.belongsTo(User, { foreignKey: 'user_id', as: 'customer' });
User.hasMany(Review, { foreignKey: 'user_id', as: 'given_reviews' });

module.exports = {
  User,
  Type,
  Feature,
  Property,
  Lead,
  Schedule,
  Review
};
