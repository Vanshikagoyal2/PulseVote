package repositories

import "go.mongodb.org/mongo-driver/mongo/options"

// optionsUnique returns index options with a unique constraint.
func optionsUnique() *options.IndexOptions {
	return options.Index().SetUnique(true)
}
