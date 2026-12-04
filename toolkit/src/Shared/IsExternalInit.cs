// Lets C# 9 `init` accessors compile against netstandard2.1, which lacks this marker type.
// Every library compiles its own internal copy, so it never clashes with another assembly's.
namespace System.Runtime.CompilerServices
{
    internal static class IsExternalInit
    {
    }
}
