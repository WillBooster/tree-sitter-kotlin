//! This crate provides Kotlin language support for the [tree-sitter] parsing library.
//!
//! Typically, you will use the [`LANGUAGE`] constant to add this language to a
//! tree-sitter [`Parser`], and then use the parser to parse some code:
//!
//! ```
//! let code = "fun main() = println(\"Hello\")\n";
//! let mut parser = tree_sitter::Parser::new();
//! let language = tree_sitter_kotlin::LANGUAGE;
//! parser
//!     .set_language(&language.into())
//!     .expect("Error loading Kotlin parser");
//! let tree = parser.parse(code).unwrap();
//! assert!(!tree.root_node().has_error());
//! ```
//!
//! The supported [willbooster-tree-sitter] runtime is version 33.4.0 through 33.x, 36.0.3 through 36.x, 38.x, 52.0.2 through 52.x, 53.x, or 54.x; the upstream
//! tree-sitter runtime and WillBooster runtimes prior to 33.4.0 reject the parser.
//!
//! [`Parser`]: https://docs.rs/willbooster-tree-sitter/54.0.0/tree_sitter/struct.Parser.html
//! [willbooster-tree-sitter]: https://crates.io/crates/willbooster-tree-sitter
//! [tree-sitter]: https://tree-sitter.github.io/

use tree_sitter_language::LanguageFn;

unsafe extern "C" {
    fn tree_sitter_kotlin() -> *const ();
}

/// The tree-sitter [`LanguageFn`] for this grammar.
pub const LANGUAGE: LanguageFn = unsafe { LanguageFn::from_raw(tree_sitter_kotlin) };

/// The content of the [`node-types.json`] file for this grammar.
///
/// [`node-types.json`]: https://tree-sitter.github.io/tree-sitter/using-parsers/6-static-node-types
pub const NODE_TYPES: &str = include_str!("../../src/node-types.json");

#[cfg(test)]
mod tests {
    #[test]
    fn test_can_load_grammar() {
        let mut parser = tree_sitter::Parser::new();
        parser
            .set_language(&super::LANGUAGE.into())
            .expect("Error loading Kotlin parser");
    }
}
